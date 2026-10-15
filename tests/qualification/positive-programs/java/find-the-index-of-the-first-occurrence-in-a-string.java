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
String t=str(d.get("text")),s=str(d.get("needle"));if(s.isEmpty())return 0;int[]p=new int[s.length()];for(int i=1,j=0;i<s.length();i++){while(j>0&&s.charAt(i)!=s.charAt(j))j=p[j-1];if(s.charAt(i)==s.charAt(j))j++;p[i]=j;}for(int i=0,j=0;i<t.length();i++){while(j>0&&t.charAt(i)!=s.charAt(j))j=p[j-1];if(t.charAt(i)==s.charAt(j))j++;if(j==s.length())return i-j+1;}return -1;
    }
}
