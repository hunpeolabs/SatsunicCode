import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
String order=str(d.get("order"));List<Object> words=list(d.get("words"));for(int i=1;i<words.size();i++){String a=str(words.get(i-1)),b=str(words.get(i));int j=0;while(j<a.length()&&j<b.length()&&a.charAt(j)==b.charAt(j))j++;if(j==b.length()&&a.length()>b.length())return false;if(j<a.length()&&j<b.length()&&order.indexOf(a.charAt(j))>order.indexOf(b.charAt(j)))return false;}return true;
    }
}
