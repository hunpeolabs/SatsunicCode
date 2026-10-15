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
String text=str(d.get("text"));int k=(int)num(d.get("k"));char[]s=new char[text.length()];int[]counts=new int[text.length()];int n=0;for(char c:text.toCharArray()){if(n>0&&s[n-1]==c)counts[n-1]++;else{s[n]=c;counts[n++]=1;}if(counts[n-1]==k)n--;}StringBuilder out=new StringBuilder();for(int i=0;i<n;i++)out.append(String.valueOf(s[i]).repeat(counts[i]));return out.toString();
    }
}
