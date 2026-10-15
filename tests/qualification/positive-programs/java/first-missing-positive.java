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
long[]a=arr(d.get("values"));for(int i=0;i<a.length;i++)while(a[i]>=1&&a[i]<=a.length&&a[(int)a[i]-1]!=a[i]){int j=(int)a[i]-1;long t=a[j];a[j]=a[i];a[i]=t;}for(int i=0;i<a.length;i++)if(a[i]!=i+1)return i+1;return a.length+1;
    }
}
